import { PrismaClient, Prisma } from '@prisma/client';
import Decimal from 'decimal.js';

export interface CreateEquipmentInput {
  sku: string;
  name: string;
  unit: string;
  trackingMode?: string;
  serialNumbersJson?: string | null;
  openingQty?: number;
  lowStockThreshold?: number;
  dailyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  minRentalDays?: number;
  replacementCost?: number;
  defaultRepairFee?: number;
  taxGroupId: string;
  customGstRate?: number | null;
}

export interface UpdateEquipmentInput {
  id: string;
  name?: string;
  unit?: string;
  trackingMode?: string;
  serialNumbersJson?: string | null;
  lowStockThreshold?: number;
  dailyRate?: number;
  weeklyRate?: number;
  monthlyRate?: number;
  minRentalDays?: number;
  replacementCost?: number;
  defaultRepairFee?: number;
  taxGroupId?: string;
  customGstRate?: number | null;
  stockAdjustmentDelta?: number;
  stockAdjustmentReason?: string;
}

export async function addEquipmentItem(tx: Prisma.TransactionClient, data: CreateEquipmentInput) {
  const openingQty = data.openingQty || 0;

  const item = await tx.equipmentItem.create({
    data: {
      sku: data.sku,
      name: data.name,
      unit: data.unit,
      trackingMode: data.trackingMode || 'BULK',
      serialNumbersJson: data.serialNumbersJson || null,
      totalOwned: openingQty,
      yardAvailable: openingQty,
      outOnRent: 0,
      underRepair: 0,
      lostScrapped: 0,
      lowStockThreshold: data.lowStockThreshold ?? 10,
      dailyRate: new Prisma.Decimal(data.dailyRate || 0),
      weeklyRate: new Prisma.Decimal(data.weeklyRate || 0),
      monthlyRate: new Prisma.Decimal(data.monthlyRate || 0),
      minRentalDays: data.minRentalDays || 1,
      replacementCost: new Prisma.Decimal(data.replacementCost || 0),
      defaultRepairFee: new Prisma.Decimal(data.defaultRepairFee || 0),
      taxGroupId: data.taxGroupId,
      customGstRate: data.customGstRate ? new Prisma.Decimal(data.customGstRate) : null,
    },
  });

  if (openingQty > 0) {
    await tx.stockLedger.create({
      data: {
        itemId: item.id,
        movementType: 'OPENING',
        deltaQty: openingQty,
        yardBalanceAfter: openingQty,
        referenceNo: 'OPENING',
        notes: `Opening initial inventory for ${item.name}`,
      },
    });
  }

  await tx.auditLog.create({
    data: {
      action: 'CREATE',
      entityType: 'EQUIPMENT',
      entityId: item.id,
      summary: `Created equipment item "${item.name}" (SKU: ${item.sku}) with opening qty ${openingQty}`,
      afterJson: JSON.stringify(item),
    },
  });

  return item;
}

export async function editEquipmentItem(tx: Prisma.TransactionClient, data: UpdateEquipmentInput) {
  const current = await tx.equipmentItem.findUniqueOrThrow({
    where: { id: data.id },
  });

  let newYardAvailable = current.yardAvailable;
  let newTotalOwned = current.totalOwned;

  // Manual stock adjustment if requested
  if (data.stockAdjustmentDelta && data.stockAdjustmentDelta !== 0) {
    newYardAvailable = current.yardAvailable + data.stockAdjustmentDelta;
    newTotalOwned = current.totalOwned + data.stockAdjustmentDelta;

    if (newYardAvailable < 0) {
      throw new Error(`Cannot adjust stock below zero available. Current yard stock: ${current.yardAvailable}`);
    }

    await tx.stockLedger.create({
      data: {
        itemId: current.id,
        movementType: 'AUDIT_ADJUST',
        deltaQty: data.stockAdjustmentDelta,
        yardBalanceAfter: newYardAvailable,
        referenceNo: 'MANUAL-ADJUST',
        notes: data.stockAdjustmentReason || 'Manual stock correction by operator',
      },
    });
  }

  const updated = await tx.equipmentItem.update({
    where: { id: data.id },
    data: {
      name: data.name ?? current.name,
      unit: data.unit ?? current.unit,
      trackingMode: data.trackingMode ?? current.trackingMode,
      serialNumbersJson: data.serialNumbersJson !== undefined ? data.serialNumbersJson : current.serialNumbersJson,
      lowStockThreshold: data.lowStockThreshold ?? current.lowStockThreshold,
      dailyRate: data.dailyRate !== undefined ? new Prisma.Decimal(data.dailyRate) : current.dailyRate,
      weeklyRate: data.weeklyRate !== undefined ? new Prisma.Decimal(data.weeklyRate) : current.weeklyRate,
      monthlyRate: data.monthlyRate !== undefined ? new Prisma.Decimal(data.monthlyRate) : current.monthlyRate,
      minRentalDays: data.minRentalDays ?? current.minRentalDays,
      replacementCost: data.replacementCost !== undefined ? new Prisma.Decimal(data.replacementCost) : current.replacementCost,
      defaultRepairFee: data.defaultRepairFee !== undefined ? new Prisma.Decimal(data.defaultRepairFee) : current.defaultRepairFee,
      taxGroupId: data.taxGroupId ?? current.taxGroupId,
      customGstRate: data.customGstRate !== undefined ? (data.customGstRate ? new Prisma.Decimal(data.customGstRate) : null) : current.customGstRate,
      yardAvailable: newYardAvailable,
      totalOwned: newTotalOwned,
    },
  });

  await tx.auditLog.create({
    data: {
      action: 'UPDATE',
      entityType: 'EQUIPMENT',
      entityId: updated.id,
      summary: `Updated equipment item "${updated.name}" (${updated.sku})`,
      beforeJson: JSON.stringify(current),
      afterJson: JSON.stringify(updated),
    },
  });

  return updated;
}

export async function deleteOrArchiveEquipmentItem(tx: Prisma.TransactionClient, id: string) {
  const item = await tx.equipmentItem.findUniqueOrThrow({
    where: { id },
    include: {
      challanLines: true,
      invoiceLines: true,
      rentalBatches: true,
    },
  });

  // Guard: Block if out on rent or under repair
  if (item.outOnRent > 0) {
    throw new Error(
      `Cannot delete or archive "${item.name}": ${item.outOnRent} units are currently out on rent at active sites.`
    );
  }

  if (item.underRepair > 0) {
    throw new Error(
      `Cannot delete or archive "${item.name}": ${item.underRepair} units are currently in the repair bay.`
    );
  }

  const hasHistory = item.challanLines.length > 0 || item.invoiceLines.length > 0 || item.rentalBatches.length > 0;

  if (hasHistory) {
    // Soft archive to protect accounting and historical invoices
    const archived = await tx.equipmentItem.update({
      where: { id },
      data: { isArchived: true },
    });

    await tx.auditLog.create({
      data: {
        action: 'UPDATE',
        entityType: 'EQUIPMENT',
        entityId: id,
        summary: `Soft-archived equipment "${item.name}" (${item.sku}) to preserve historical challans and invoices.`,
        beforeJson: JSON.stringify({ isArchived: false }),
        afterJson: JSON.stringify({ isArchived: true }),
      },
    });

    return { action: 'ARCHIVED', item: archived };
  } else {
    // Hard delete
    await tx.stockLedger.deleteMany({ where: { itemId: id } });
    await tx.equipmentKitLine.deleteMany({ where: { itemId: id } });
    const deleted = await tx.equipmentItem.delete({ where: { id } });

    await tx.auditLog.create({
      data: {
        action: 'DELETE',
        entityType: 'EQUIPMENT',
        entityId: id,
        summary: `Permanently deleted equipment item "${item.name}" (zero history).`,
      },
    });

    return { action: 'DELETED', item: deleted };
  }
}

/**
 * Physical Yard Stock Audit Verification
 */
export async function performPhysicalStockAudit(
  tx: Prisma.TransactionClient,
  audits: { itemId: string; physicalCount: number; notes?: string }[]
) {
  const results = [];

  for (const entry of audits) {
    const item = await tx.equipmentItem.findUniqueOrThrow({
      where: { id: entry.itemId },
    });

    const systemCount = item.yardAvailable;
    const variance = entry.physicalCount - systemCount;

    if (variance !== 0) {
      const newYardAvailable = entry.physicalCount;
      const newTotalOwned = item.totalOwned + variance;

      await tx.equipmentItem.update({
        where: { id: entry.itemId },
        data: {
          yardAvailable: newYardAvailable,
          totalOwned: newTotalOwned,
        },
      });

      await tx.stockLedger.create({
        data: {
          itemId: entry.itemId,
          movementType: 'AUDIT_ADJUST',
          deltaQty: variance,
          yardBalanceAfter: newYardAvailable,
          referenceNo: 'PHYSICAL-AUDIT',
          notes: `Physical verification: System was ${systemCount}, Count was ${entry.physicalCount} (Variance: ${variance > 0 ? '+' : ''}${variance}). ${entry.notes || ''}`,
        },
      });

      results.push({
        itemId: item.id,
        sku: item.sku,
        name: item.name,
        systemCount,
        physicalCount: entry.physicalCount,
        variance,
      });
    }
  }

  await tx.auditLog.create({
    data: {
      action: 'ADJUST',
      entityType: 'STOCK',
      entityId: 'AUDIT',
      summary: `Completed Physical Yard Stock Audit for ${audits.length} items (${results.length} variances adjusted).`,
      afterJson: JSON.stringify(results),
    },
  });

  return results;
}

