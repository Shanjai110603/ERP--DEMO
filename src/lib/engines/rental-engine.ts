import { PrismaClient, Prisma } from '@prisma/client';
import Decimal from 'decimal.js';

export interface ProcessOutwardItem {
  itemId: string;
  qty: number;
  rate?: number;
}

export interface ProcessOutwardParams {
  partyId: string;
  toSiteId: string;
  challanDate: Date;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  transportFee?: number;
  hamaliFee?: number;
  receiverSignature?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  signedAt?: Date | null;
  notes?: string | null;
  items: ProcessOutwardItem[];
}

export interface ReturnItemLine {
  itemId: string;
  qtyGood: number;
  qtyDamaged: number;
  qtyLost: number;
  appliedRepairFee?: number;
  appliedShortageFee?: number;
}

export interface ProcessInwardParams {
  partyId: string;
  fromSiteId: string;
  challanDate: Date;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  transportFee?: number;
  receiverSignature?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  signedAt?: Date | null;
  notes?: string | null;
  lines: ReturnItemLine[];
  graceHours?: number;
  waivedDaysMap?: Record<string, number>; // itemId -> waived days
}

/**
 * Calculates rental days between two dates, enforcing minRentalDays, graceHours, and waivedDays
 */
export function calculateRentalDays(
  startDate: Date,
  endDate: Date,
  minRentalDays: number = 1,
  graceHours: number = 2,
  waivedDays: number = 0
): number {
  const start = new Date(startDate);
  const end = new Date(endDate);

  // Normalize to millisecond delta
  const diffMs = end.getTime() - start.getTime();
  let days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 1) days = 1;

  // Grace hour rule: If returned before or at grace hours on return date, waive that final day
  if (end.getHours() <= graceHours && days > 1) {
    days -= 1;
  }

  // Waived days (rain, strike, holiday)
  if (waivedDays > 0) {
    days = Math.max(1, days - waivedDays);
  }

  // Minimum rental days enforcement
  return Math.max(days, minRentalDays);
}

/**
 * Process Outward Dispatch Challan inside an atomic Prisma transaction
 */
export async function processOutwardChallan(
  tx: Prisma.TransactionClient,
  params: ProcessOutwardParams
) {
  // 1. Generate sequential DC Number
  const settings = await tx.companySettings.findFirst();
  const dcPrefix = settings?.dcPrefix || 'DC-';
  const count = await tx.challan.count();
  const year = new Date().getFullYear();
  const dcNumber = `${dcPrefix}${year}-${String(count + 1).padStart(4, '0')}`;

  // 2. Validate stock availability and lock items
  for (const item of params.items) {
    const dbItem = await tx.equipmentItem.findUnique({
      where: { id: item.itemId },
    });
    if (!dbItem) {
      throw new Error(`Equipment item with ID ${item.itemId} not found.`);
    }
    if (dbItem.yardAvailable < item.qty) {
      throw new Error(
        `Insufficient stock for "${dbItem.name}". Available in yard: ${dbItem.yardAvailable}, requested: ${item.qty}`
      );
    }
  }

  // 3. Create Challan record
  const challan = await tx.challan.create({
    data: {
      dcNumber,
      type: 'OUTWARD',
      partyId: params.partyId,
      toSiteId: params.toSiteId,
      challanDate: params.challanDate,
      vehicleNo: params.vehicleNo,
      driverName: params.driverName,
      driverPhone: params.driverPhone,
      transportFee: new Prisma.Decimal(params.transportFee || 0),
      hamaliFee: new Prisma.Decimal(params.hamaliFee || 0),
      receiverSignature: params.receiverSignature || null,
      receiverName: params.receiverName || null,
      receiverPhone: params.receiverPhone || null,
      signedAt: params.receiverSignature ? (params.signedAt || new Date()) : null,
      notes: params.notes,
      lines: {
        create: params.items.map((line) => ({
          itemId: line.itemId,
          qtyGood: line.qty,
          qtyDamaged: 0,
          qtyLost: 0,
          appliedRepairFee: new Prisma.Decimal(0),
          appliedShortageFee: new Prisma.Decimal(0),
        })),
      },
    },
  });

  // 4. Update equipment quantities, stock ledger, and rental batches
  for (const line of params.items) {
    const dbItem = await tx.equipmentItem.findUniqueOrThrow({
      where: { id: line.itemId },
    });

    const newYardAvailable = dbItem.yardAvailable - line.qty;
    const newOutOnRent = dbItem.outOnRent + line.qty;

    await tx.equipmentItem.update({
      where: { id: line.itemId },
      data: {
        yardAvailable: newYardAvailable,
        outOnRent: newOutOnRent,
      },
    });

    // Write StockLedger audit entry
    await tx.stockLedger.create({
      data: {
        itemId: line.itemId,
        partyId: params.partyId,
        siteId: params.toSiteId,
        movementType: 'OUTWARD',
        deltaQty: -line.qty,
        yardBalanceAfter: newYardAvailable,
        referenceNo: dcNumber,
        notes: `Dispatched to site via ${params.vehicleNo || 'Vehicle'}`,
      },
    });

    // Determine agreed daily rate
    const agreedRate = line.rate !== undefined && line.rate > 0
      ? new Prisma.Decimal(line.rate)
      : dbItem.dailyRate;

    // Create Active RentalBatch
    await tx.rentalBatch.create({
      data: {
        partyId: params.partyId,
        siteId: params.toSiteId,
        itemId: line.itemId,
        sourceChallanId: challan.id,
        initialQty: line.qty,
        openQty: line.qty,
        startDate: params.challanDate,
        lastBilledDate: params.challanDate,
        agreedDailyRate: agreedRate,
        minRentalDays: dbItem.minRentalDays,
        status: 'ACTIVE',
      },
    });
  }

  // 5. Append to AuditLog
  await tx.auditLog.create({
    data: {
      action: 'DISPATCH',
      entityType: 'CHALLAN',
      entityId: challan.id,
      summary: `Created Outward DC ${dcNumber} for party with ${params.items.length} items.`,
      afterJson: JSON.stringify(challan),
    },
  });

  return challan;
}

/**
 * Process Partial Inward Return Challan with FIFO Batch-Splitting
 */
export async function processInwardReturn(
  tx: Prisma.TransactionClient,
  params: ProcessInwardParams
) {
  const settings = await tx.companySettings.findFirst();
  const dcPrefix = settings?.dcPrefix || 'DC-';
  const count = await tx.challan.count();
  const year = new Date().getFullYear();
  const dcNumber = `${dcPrefix}${year}-RET-${String(count + 1).padStart(4, '0')}`;

  const challan = await tx.challan.create({
    data: {
      dcNumber,
      type: 'INWARD',
      partyId: params.partyId,
      fromSiteId: params.fromSiteId,
      challanDate: params.challanDate,
      vehicleNo: params.vehicleNo,
      driverName: params.driverName,
      driverPhone: params.driverPhone,
      transportFee: new Prisma.Decimal(params.transportFee || 0),
      receiverSignature: params.receiverSignature || null,
      receiverName: params.receiverName || null,
      receiverPhone: params.receiverPhone || null,
      signedAt: params.receiverSignature ? (params.signedAt || new Date()) : null,
      notes: params.notes,
      lines: {
        create: params.lines.map((l) => ({
          itemId: l.itemId,
          qtyGood: l.qtyGood,
          qtyDamaged: l.qtyDamaged,
          qtyLost: l.qtyLost,
          appliedRepairFee: new Prisma.Decimal(l.appliedRepairFee || 0),
          appliedShortageFee: new Prisma.Decimal(l.appliedShortageFee || 0),
        })),
      },
    },
  });

  for (const line of params.lines) {
    const totalReturned = line.qtyGood + line.qtyDamaged + line.qtyLost;
    if (totalReturned <= 0) continue;

    const dbItem = await tx.equipmentItem.findUniqueOrThrow({
      where: { id: line.itemId },
    });

    // 1. Update stock buckets
    const newYardAvailable = dbItem.yardAvailable + line.qtyGood;
    const newOutOnRent = Math.max(0, dbItem.outOnRent - totalReturned);
    const newUnderRepair = dbItem.underRepair + line.qtyDamaged;
    const newLostScrapped = dbItem.lostScrapped + line.qtyLost;

    await tx.equipmentItem.update({
      where: { id: line.itemId },
      data: {
        yardAvailable: newYardAvailable,
        outOnRent: newOutOnRent,
        underRepair: newUnderRepair,
        lostScrapped: newLostScrapped,
      },
    });

    // 2. Write StockLedger entries for each condition
    if (line.qtyGood > 0) {
      await tx.stockLedger.create({
        data: {
          itemId: line.itemId,
          partyId: params.partyId,
          siteId: params.fromSiteId,
          movementType: 'INWARD_GOOD',
          deltaQty: line.qtyGood,
          yardBalanceAfter: newYardAvailable,
          referenceNo: dcNumber,
          notes: 'Returned in good ready condition',
        },
      });
    }

    if (line.qtyDamaged > 0) {
      await tx.stockLedger.create({
        data: {
          itemId: line.itemId,
          partyId: params.partyId,
          siteId: params.fromSiteId,
          movementType: 'INWARD_DAMAGED',
          deltaQty: line.qtyDamaged,
          yardBalanceAfter: newYardAvailable,
          referenceNo: dcNumber,
          notes: `Sent to repair bay (Fee: ₹${line.appliedRepairFee || 0})`,
        },
      });

      // Log into repair table
      await tx.repairLog.create({
        data: {
          itemId: line.itemId,
          damagedQty: line.qtyDamaged,
          damageDescription: `Returned damaged on DC ${dcNumber}`,
          repairCost: new Prisma.Decimal(line.appliedRepairFee || 0),
          status: 'IN_BAY',
          receivedDate: params.challanDate,
        },
      });
    }

    if (line.qtyLost > 0) {
      await tx.stockLedger.create({
        data: {
          itemId: line.itemId,
          partyId: params.partyId,
          siteId: params.fromSiteId,
          movementType: 'INWARD_LOST',
          deltaQty: -line.qtyLost,
          yardBalanceAfter: newYardAvailable,
          referenceNo: dcNumber,
          notes: `Lost/Shortage reported (Recovery: ₹${line.appliedShortageFee || 0})`,
        },
      });
    }

    // 3. FIFO Rental Batch Splitting
    let remainingToReturn = totalReturned;
    const openBatches = await tx.rentalBatch.findMany({
      where: {
        partyId: params.partyId,
        siteId: params.fromSiteId,
        itemId: line.itemId,
        status: 'ACTIVE',
        openQty: { gt: 0 },
      },
      orderBy: { startDate: 'asc' }, // FIFO: consume oldest first
    });

    for (const batch of openBatches) {
      if (remainingToReturn <= 0) break;

      if (batch.openQty <= remainingToReturn) {
        // Entire batch is consumed and closed
        remainingToReturn -= batch.openQty;
        await tx.rentalBatch.update({
          where: { id: batch.id },
          data: {
            openQty: 0,
            closedDate: params.challanDate,
            status: 'CLOSED',
          },
        });
      } else {
        // Partial batch return: split into closed portion and remaining active portion
        const returnedPortion = remainingToReturn;
        const remainingOpenQty = batch.openQty - returnedPortion;
        remainingToReturn = 0;

        // Keep existing batch active with reduced openQty
        await tx.rentalBatch.update({
          where: { id: batch.id },
          data: {
            openQty: remainingOpenQty,
          },
        });

        // Spawn closed historical batch for returned portion with locked closedDate
        await tx.rentalBatch.create({
          data: {
            partyId: batch.partyId,
            siteId: batch.siteId,
            itemId: batch.itemId,
            sourceChallanId: batch.sourceChallanId,
            initialQty: returnedPortion,
            openQty: 0,
            startDate: batch.startDate,
            lastBilledDate: batch.lastBilledDate,
            closedDate: params.challanDate,
            agreedDailyRate: batch.agreedDailyRate,
            minRentalDays: batch.minRentalDays,
            status: 'CLOSED',
          },
        });
      }
    }
  }

  // Audit log
  await tx.auditLog.create({
    data: {
      action: 'RETURN',
      entityType: 'CHALLAN',
      entityId: challan.id,
      summary: `Processed Inward Return DC ${dcNumber} for party with batch-splitting.`,
      afterJson: JSON.stringify(challan),
    },
  });

  return challan;
}

/**
 * Process Site-to-Site Transfer
 */
export async function processSiteTransfer(
  tx: Prisma.TransactionClient,
  params: {
    partyId: string;
    fromSiteId: string;
    toSiteId: string;
    challanDate: Date;
    vehicleNo?: string | null;
    driverName?: string | null;
    transportFee?: number;
    lines: { itemId: string; qty: number }[];
  }
) {
  const settings = await tx.companySettings.findFirst();
  const dcPrefix = settings?.dcPrefix || 'DC-';
  const count = await tx.challan.count();
  const year = new Date().getFullYear();
  const dcNumber = `${dcPrefix}${year}-TRF-${String(count + 1).padStart(4, '0')}`;

  const challan = await tx.challan.create({
    data: {
      dcNumber,
      type: 'SITE_TRANSFER',
      partyId: params.partyId,
      fromSiteId: params.fromSiteId,
      toSiteId: params.toSiteId,
      challanDate: params.challanDate,
      vehicleNo: params.vehicleNo,
      driverName: params.driverName,
      transportFee: new Prisma.Decimal(params.transportFee || 0),
      lines: {
        create: params.lines.map((l) => ({
          itemId: l.itemId,
          qtyGood: l.qty,
          qtyDamaged: 0,
          qtyLost: 0,
          appliedRepairFee: new Prisma.Decimal(0),
          appliedShortageFee: new Prisma.Decimal(0),
        })),
      },
    },
  });

  // Transfer batches between sites
  for (const line of params.lines) {
    let remainingToTransfer = line.qty;

    const sourceBatches = await tx.rentalBatch.findMany({
      where: {
        partyId: params.partyId,
        siteId: params.fromSiteId,
        itemId: line.itemId,
        status: 'ACTIVE',
        openQty: { gt: 0 },
      },
      orderBy: { startDate: 'asc' },
    });

    for (const batch of sourceBatches) {
      if (remainingToTransfer <= 0) break;

      const transferCount = Math.min(batch.openQty, remainingToTransfer);
      remainingToTransfer -= transferCount;

      // Deduct from old batch
      await tx.rentalBatch.update({
        where: { id: batch.id },
        data: { openQty: batch.openQty - transferCount },
      });

      // Create new batch at destination site
      await tx.rentalBatch.create({
        data: {
          partyId: params.partyId,
          siteId: params.toSiteId,
          itemId: line.itemId,
          sourceChallanId: challan.id,
          initialQty: transferCount,
          openQty: transferCount,
          startDate: params.challanDate,
          lastBilledDate: params.challanDate,
          agreedDailyRate: batch.agreedDailyRate,
          minRentalDays: batch.minRentalDays,
          status: 'ACTIVE',
        },
      });
    }
  }

  return challan;
}

