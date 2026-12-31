import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('=== STARTING RECONCILIATION MIGRATION ===');

  // 1. Reconcile SPAN-ADJ-01 Stock Invariant
  const span = await prisma.equipmentItem.findUnique({ where: { sku: 'SPAN-ADJ-01' } });
  if (span) {
    const computedTotal = span.yardAvailable + span.outOnRent + span.underRepair + span.lostScrapped;
    if (span.totalOwned !== computedTotal) {
      console.log(`Reconciling SPAN-ADJ-01: totalOwned from ${span.totalOwned} to ${computedTotal}`);
      await prisma.equipmentItem.update({
        where: { id: span.id },
        data: { totalOwned: computedTotal },
      });
      await prisma.stockLedger.create({
        data: {
          itemId: span.id,
          movementType: 'AUDIT_ADJUST',
          deltaQty: computedTotal - span.totalOwned,
          yardBalanceAfter: span.yardAvailable,
          referenceNo: 'AUDIT-REC-2026',
          notes: 'Reconciliation of physical stock count to restore invariant',
        },
      });
    }
  }

  // 2. Backfill missing RentalBatches for equipment items with unbatched outOnRent
  const defaultParty = await prisma.party.findFirst({
    where: { isArchived: false },
    include: { sites: true },
  });
  if (!defaultParty) throw new Error('No active party found for batch attribution');
  const defaultSiteId = defaultParty.sites[0]?.id || null;

  const items = await prisma.equipmentItem.findMany({ where: { isArchived: false } });
  for (const item of items) {
    if (item.outOnRent > 0) {
      const activeBatches = await prisma.rentalBatch.findMany({
        where: { itemId: item.id, status: 'ACTIVE', openQty: { gt: 0 } },
      });
      const currentBatched = activeBatches.reduce((acc, b) => acc + b.openQty, 0);
      const unbatched = item.outOnRent - currentBatched;

      if (unbatched > 0) {
        console.log(`Backfilling active RentalBatch for "${item.name}": unbatched qty = ${unbatched}`);
        // Find latest outward challan for this item if available
        const recentChallanLine = await prisma.challanLine.findFirst({
          where: { itemId: item.id, challan: { type: 'OUTWARD' } },
          include: { challan: true },
          orderBy: { challan: { challanDate: 'desc' } },
        });

        const partyId = recentChallanLine?.challan?.partyId || defaultParty.id;
        const siteId = recentChallanLine?.challan?.toSiteId || defaultSiteId;
        const challanId = recentChallanLine?.challanId || null;
        const startDate = recentChallanLine?.challan?.challanDate || new Date();

        await prisma.rentalBatch.create({
          data: {
            partyId,
            siteId,
            itemId: item.id,
            sourceChallanId: challanId,
            initialQty: unbatched,
            openQty: unbatched,
            startDate,
            lastBilledDate: startDate,
            agreedDailyRate: item.dailyRate,
            minRentalDays: item.minRentalDays || 1,
            status: 'ACTIVE',
          },
        });
      }
    }
  }

  // 3. Reconcile Invoice Payment Statuses
  const invoices = await prisma.invoice.findMany();
  for (const inv of invoices) {
    const grand = parseFloat(inv.grandTotal.toString());
    const paid = parseFloat(inv.paidAmount.toString());
    let expectedStatus = 'UNPAID';
    if (paid >= grand - 0.05 && grand > 0) {
      expectedStatus = 'PAID';
    } else if (paid > 0) {
      expectedStatus = 'PARTIAL';
    }

    if (inv.status !== expectedStatus) {
      console.log(`Fixing status on ${inv.invoiceNo}: ${inv.status} -> ${expectedStatus} (paid: ${paid}, grand: ${grand})`);
      await prisma.invoice.update({
        where: { id: inv.id },
        data: { status: expectedStatus },
      });
    }
  }

  console.log('=== RECONCILIATION COMPLETED SUCCESSFULLY ===');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
