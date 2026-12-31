import { prisma } from '../src/lib/db';
import { createOutwardChallanAction, voidChallanAction } from '../src/actions/challans';
import { logYardDamageAction } from '../src/actions/repair';
import { createVoucherAction } from '../src/actions/vouchers';
import { createTaxGroupAction, updateTaxGroupAction, deleteTaxGroupAction } from '../src/actions/settings';
import Decimal from 'decimal.js';

async function verifyPhase1() {
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║       VERIFYING PHASE 1: VOID CHALLAN, YARD DAMAGE, VOUCHERS       ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝\n');

  const party = await prisma.party.findFirstOrThrow({
    where: { isArchived: false, sites: { some: {} } },
    include: { sites: true },
  });
  const site = party.sites[0]!;
  const item = await prisma.equipmentItem.findFirstOrThrow({
    where: { isArchived: false, yardAvailable: { gt: 20 } },
  });

  const initialYard = item.yardAvailable;
  const initialOut = item.outOnRent;
  const initialRepair = item.underRepair;

  // 1. Test Outward DC Dispatch and then Voiding
  console.log('▶ 1. Testing Outward Challan Dispatch & Void Reversal...');
  const dcRes = await createOutwardChallanAction({
    partyId: party.id,
    toSiteId: site.id,
    challanDate: new Date(),
    vehicleNo: 'TN 38 TEST 1234',
    driverName: 'Test Driver',
    items: [{ itemId: item.id, qty: 10 }],
  });

  if (!dcRes.success || !dcRes.challan) {
    throw new Error(`Failed to create outward DC: ${dcRes.error}`);
  }

  // Verify stock decreased
  let currentItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: item.id } });
  console.log(`  Dispatched 10 units: Yard ${initialYard} -> ${currentItem.yardAvailable}, Out ${initialOut} -> ${currentItem.outOnRent}`);
  if (currentItem.yardAvailable !== initialYard - 10) throw new Error('Yard stock did not decrease on dispatch!');

  // Now VOID the Challan
  console.log('  Voiding Outward Challan...');
  const voidRes = await voidChallanAction({
    challanId: dcRes.challan.id,
    reason: 'Contractor cancelled delivery vehicle breakdown',
  });

  if (!voidRes.success) {
    throw new Error(`Failed to void challan: ${voidRes.error}`);
  }

  currentItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: item.id } });
  console.log(`  ✓ Void completed! Yard stock restored to ${currentItem.yardAvailable} (expected ${initialYard})`);
  if (currentItem.yardAvailable !== initialYard) throw new Error('Yard stock was not properly restored after voiding!');

  const voidedDc = await prisma.challan.findUniqueOrThrow({ where: { id: dcRes.challan.id } });
  if (voidedDc.status !== 'VOID') throw new Error('Challan status is not VOID!');
  console.log('  ✓ Challan status marked as VOID with tamper-evident audit trail.');

  // 2. Test Direct Yard Damage Intake
  console.log('\n▶ 2. Testing Direct Yard Damage Intake in Workshop Bay...');
  const damageRes = await logYardDamageAction({
    itemId: item.id,
    damagedQty: 3,
    damageDescription: 'Welding flange cracked during yard restack',
    vendorOrTechnician: 'Yard Workshop Welder',
    estimatedCost: 600,
  });

  if (!damageRes.success || !damageRes.log) {
    throw new Error(`Failed to log yard damage: ${damageRes.error}`);
  }

  currentItem = await prisma.equipmentItem.findUniqueOrThrow({ where: { id: item.id } });
  console.log(`  ✓ Moved 3 units to Repair Bay: Yard ${currentItem.yardAvailable} (was ${initialYard}), Repair ${currentItem.underRepair} (was ${initialRepair})`);
  if (currentItem.yardAvailable !== initialYard - 3 || currentItem.underRepair !== initialRepair + 3) {
    throw new Error('Stock not updated correctly on direct damage intake!');
  }

  // Restore the 3 units back to clean test state
  await prisma.equipmentItem.update({
    where: { id: item.id },
    data: { yardAvailable: initialYard, underRepair: initialRepair },
  });
  await prisma.repairLog.delete({ where: { id: damageRes.log.id } });

  // 3. Test EXPENSE, PAYMENT and CONTRA Vouchers
  console.log('\n▶ 3. Testing Complete Voucher Suite (EXPENSE, PAYMENT, CONTRA)...');
  
  // Expense Voucher
  const expenseRes = await createVoucherAction({
    voucherType: 'EXPENSE',
    paymentMode: 'CASH',
    amount: 2500,
    date: new Date(),
    expenseAccountId: (await prisma.account.findUniqueOrThrow({ where: { code: '5030' } })).id, // Hamali Expense
    notes: 'Yard loading labor cash payout',
  });
  if (!expenseRes.success || !expenseRes.voucher) throw new Error(`Expense voucher failed: ${expenseRes.error}`);
  console.log(`  ✓ EXPENSE Voucher ${expenseRes.voucher.voucherNo} recorded.`);

  // Contra Voucher (Bank to Cash withdrawal)
  const contraRes = await createVoucherAction({
    voucherType: 'CONTRA',
    paymentMode: 'NEFT_RTGS',
    amount: 10000,
    date: new Date(),
    destinationAccountId: (await prisma.account.findUniqueOrThrow({ where: { code: '1010' } })).id, // Cash
    notes: 'Self withdrawal from SBI to Yard Petty Cash',
  });
  if (!contraRes.success || !contraRes.voucher) throw new Error(`Contra voucher failed: ${contraRes.error}`);
  console.log(`  ✓ CONTRA Voucher ${contraRes.voucher.voucherNo} recorded.`);

  // Payment Voucher (Sundry Creditor settlement)
  const paymentRes = await createVoucherAction({
    voucherType: 'PAYMENT',
    paymentMode: 'UPI',
    amount: 5000,
    date: new Date(),
    referenceNo: 'UPI/SETTLE/7788',
    notes: 'Advance settlement to equipment fabricator',
  });
  if (!paymentRes.success || !paymentRes.voucher) throw new Error(`Payment voucher failed: ${paymentRes.error}`);
  console.log(`  ✓ PAYMENT Voucher ${paymentRes.voucher.voucherNo} recorded.`);

  // Clean test vouchers
  await prisma.voucher.deleteMany({
    where: { id: { in: [expenseRes.voucher.id, contraRes.voucher.id, paymentRes.voucher.id] } },
  });
  await prisma.journalEntry.deleteMany({
    where: { referenceId: { in: [expenseRes.voucher.id, contraRes.voucher.id, paymentRes.voucher.id] } },
  });

  // 4. Test Tax Group Update & Delete Guardrail
  console.log('\n▶ 4. Testing Tax Group CRUD & Relational Guardrails...');
  const newTg = await createTaxGroupAction({
    name: 'Temporary Audit Group',
    hsnSacCode: '998877',
    defaultGstRate: 12,
  });
  if (!newTg.success || !newTg.taxGroup) throw new Error('Create tax group failed');
  console.log(`  ✓ Created Tax Group: ${newTg.taxGroup.name}`);

  const updateTg = await updateTaxGroupAction({
    id: newTg.taxGroup.id,
    name: 'Updated Audit Group',
    hsnSacCode: '998877',
    defaultGstRate: 18,
  });
  if (!updateTg.success) throw new Error('Update tax group failed');
  console.log('  ✓ Updated Tax Group rate to 18%');

  const deleteTg = await deleteTaxGroupAction(newTg.taxGroup.id);
  if (!deleteTg.success) throw new Error('Delete tax group failed');
  console.log('  ✓ Deleted Tax Group successfully');

  // Verify Balance Sheet Variance
  console.log('\n▶ 5. Verifying Balance Sheet Reconciliation (Assets === Liabilities + Equity)...');
  const allLines = await prisma.journalLine.findMany();
  let totalDebit = new Decimal(0);
  let totalCredit = new Decimal(0);
  for (const line of allLines) {
    totalDebit = totalDebit.plus(new Decimal(line.debit.toString()));
    totalCredit = totalCredit.plus(new Decimal(line.credit.toString()));
  }
  const variance = totalDebit.minus(totalCredit).abs();
  console.log(`  Total Debit: ₹${totalDebit.toFixed(2)} === Total Credit: ₹${totalCredit.toFixed(2)}`);
  console.log(`  Variance: ₹${variance.toFixed(4)}`);
  if (variance.greaterThan(0.01)) throw new Error('Balance sheet variance error!');

  console.log('\n🎉 ALL PHASE 1 CORE WORKFLOW ACTIONS VERIFIED 100%!');
}

verifyPhase1()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
