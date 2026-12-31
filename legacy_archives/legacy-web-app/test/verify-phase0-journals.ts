import { prisma } from '../src/lib/db';
import { createVendorPurchaseAction } from '../src/actions/purchases';
import { restoreRepairedItemAction } from '../src/actions/repair';
import Decimal from 'decimal.js';

async function verifyPhase0() {
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║       VERIFYING PHASE 0: VENDOR PURCHASE & REPAIR GL JOURNALS     ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  // 1. Find or create an equipment item
  const item = await prisma.equipmentItem.findFirstOrThrow({
    where: { isArchived: false },
  });

  // 2. Test Vendor Purchase GL Journal Posting
  console.log('▶ 1. Testing Vendor Purchase GL Journal Posting...');
  const purchaseRes = await createVendorPurchaseAction({
    vendorName: 'Coimbatore Steel Rolling Mills',
    vendorGstin: '33AAACS1234F1Z5',
    billNo: `BILL-${Date.now().toString().slice(-6)}`,
    purchaseDate: new Date(),
    totalAmount: 11800,
    gstAmount: 1800,
    items: [{ itemId: item.id, qty: 10, unitCost: 1000 }],
  });

  if (!purchaseRes.success || !purchaseRes.purchase) {
    throw new Error(`Failed to create vendor purchase: ${purchaseRes.error}`);
  }

  // Find linked journal entry
  const purchaseJv = await prisma.journalEntry.findFirst({
    where: { referenceType: 'PURCHASE', referenceId: purchaseRes.purchase.id },
    include: { lines: { include: { account: true } } },
  });

  if (!purchaseJv) {
    throw new Error('❌ No journal entry created for Vendor Purchase!');
  }

  console.log(`  ✓ Journal Entry ${purchaseJv.entryNumber} created for Vendor Purchase.`);
  const pDebit = purchaseJv.lines.reduce((s, l) => s.plus(new Decimal(l.debit.toString())), new Decimal(0));
  const pCredit = purchaseJv.lines.reduce((s, l) => s.plus(new Decimal(l.credit.toString())), new Decimal(0));
  console.log(`    Debit: ₹${pDebit.toFixed(2)} === Credit: ₹${pCredit.toFixed(2)}`);
  if (!pDebit.equals(pCredit)) throw new Error('Purchase Journal is unbalanced!');

  // Verify accounts in purchase lines
  const hasAsset = purchaseJv.lines.some((l) => l.account.code === '1050' && Number(l.debit) === 10000);
  const hasCgst = purchaseJv.lines.some((l) => l.account.code === '1061' && Number(l.debit) === 900);
  const hasSgst = purchaseJv.lines.some((l) => l.account.code === '1062' && Number(l.debit) === 900);
  const hasAp = purchaseJv.lines.some((l) => l.account.code === '2010' && Number(l.credit) === 11800);

  console.log(`    Asset (1050) Dr ₹10,000: ${hasAsset}`);
  console.log(`    Input CGST (1061) Dr ₹900: ${hasCgst}`);
  console.log(`    Input SGST (1062) Dr ₹900: ${hasSgst}`);
  console.log(`    Accounts Payable (2010) Cr ₹11,800: ${hasAp}`);

  if (!hasAsset || !hasCgst || !hasSgst || !hasAp) {
    throw new Error('❌ Purchase journal accounts or amounts incorrect!');
  }

  // 3. Test Workshop Repair Cost GL Journal Posting
  console.log('\n▶ 2. Testing Workshop Repair Cost GL Journal Posting...');
  // Create a dummy repair log
  const repairLog = await prisma.repairLog.create({
    data: {
      itemId: item.id,
      damagedQty: 5,
      repairedQty: 0,
      damageDescription: 'Bent outer tube',
      repairCost: 0,
      status: 'IN_BAY',
    },
  });

  // Temporarily add 5 to underRepair
  await prisma.equipmentItem.update({
    where: { id: item.id },
    data: { underRepair: item.underRepair + 5 },
  });

  const restoreRes = await restoreRepairedItemAction({
    repairLogId: repairLog.id,
    repairedQty: 5,
    repairCost: 1500,
    vendorOrTechnician: 'Kumar Welding Works',
  });

  if (!restoreRes.success) {
    throw new Error(`Failed to restore repair: ${restoreRes.error}`);
  }

  // Find linked journal entry
  const repairJv = await prisma.journalEntry.findFirst({
    where: { referenceType: 'REPAIR', referenceId: repairLog.id },
    include: { lines: { include: { account: true } } },
  });

  if (!repairJv) {
    throw new Error('❌ No journal entry created for Repair Cost!');
  }

  console.log(`  ✓ Journal Entry ${repairJv.entryNumber} created for Repair Expense.`);
  const rDebit = repairJv.lines.reduce((s, l) => s.plus(new Decimal(l.debit.toString())), new Decimal(0));
  const rCredit = repairJv.lines.reduce((s, l) => s.plus(new Decimal(l.credit.toString())), new Decimal(0));
  console.log(`    Debit: ₹${rDebit.toFixed(2)} === Credit: ₹${rCredit.toFixed(2)}`);
  if (!rDebit.equals(rCredit)) throw new Error('Repair Journal is unbalanced!');

  const hasRepairExp = repairJv.lines.some((l) => l.account.code === '5010' && Number(l.debit) === 1500);
  const hasCash = repairJv.lines.some((l) => l.account.code === '1010' && Number(l.credit) === 1500);
  console.log(`    Repair Expense (5010) Dr ₹1,500: ${hasRepairExp}`);
  console.log(`    Cash (1010) Cr ₹1,500: ${hasCash}`);

  if (!hasRepairExp || !hasCash) {
    throw new Error('❌ Repair journal accounts or amounts incorrect!');
  }

  // 4. Check Trial Balance & Balance Sheet Equation
  console.log('\n▶ 3. Verifying Full Double-Entry Equation (Assets === Liabilities + Equity)...');
  const accounts = await prisma.account.findMany();
  const allLines = await prisma.journalLine.findMany({ include: { account: true } });

  let totalDebit = new Decimal(0);
  let totalCredit = new Decimal(0);
  for (const line of allLines) {
    totalDebit = totalDebit.plus(new Decimal(line.debit.toString()));
    totalCredit = totalCredit.plus(new Decimal(line.credit.toString()));
  }

  console.log(`  Trial Balance Total Debit:  ₹${totalDebit.toFixed(2)}`);
  console.log(`  Trial Balance Total Credit: ₹${totalCredit.toFixed(2)}`);
  const tbDiff = totalDebit.minus(totalCredit).abs();
  console.log(`  Variance: ₹${tbDiff.toFixed(4)}`);

  if (tbDiff.greaterThan(0.01)) {
    throw new Error(`❌ Trial balance variance detected: ₹${tbDiff.toFixed(4)}`);
  }

  console.log('\n🎉 ALL PHASE 0 GL JOURNALS & RECONCILIATIONS PASSED 100%!');
}

verifyPhase0()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
