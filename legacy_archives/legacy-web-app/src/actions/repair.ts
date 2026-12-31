'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { postRepairCostJournal } from '@/lib/engines/accounting-engine';

export async function restoreRepairedItemAction(data: {
  repairLogId: string;
  repairedQty: number;
  repairCost?: number;
  vendorOrTechnician?: string;
}) {
  try {
    const log = await prisma.repairLog.findUniqueOrThrow({
      where: { id: data.repairLogId },
      include: { item: true },
    });

    const qty = data.repairedQty;
    if (qty <= 0 || qty > log.damagedQty) {
      throw new Error(`Repaired qty must be between 1 and ${log.damagedQty}`);
    }

    await prisma.$transaction(async (tx) => {
      // 1. Move stock from underRepair to yardAvailable
      await tx.equipmentItem.update({
        where: { id: log.itemId },
        data: {
          underRepair: Math.max(0, log.item.underRepair - qty),
          yardAvailable: log.item.yardAvailable + qty,
        },
      });

      // 2. Update repair log
      await tx.repairLog.update({
        where: { id: data.repairLogId },
        data: {
          repairedQty: qty,
          repairCost: data.repairCost !== undefined ? new Prisma.Decimal(data.repairCost) : log.repairCost,
          vendorOrTechnician: data.vendorOrTechnician || log.vendorOrTechnician,
          status: 'REPAIRED',
          completedDate: new Date(),
        },
      });

      // 3. Stock Ledger entry
      await tx.stockLedger.create({
        data: {
          itemId: log.itemId,
          movementType: 'REPAIR_RESTORED',
          deltaQty: qty,
          yardBalanceAfter: log.item.yardAvailable + qty,
          referenceNo: `REP-${log.id.slice(-6)}`,
          notes: `Restored ${qty} units from repair bay to yard ready stock.`,
        },
      });

      // 4. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'EQUIPMENT',
          entityId: log.itemId,
          summary: `Restored ${qty} repaired units of "${log.item.name}" back to live yard stock.`,
        },
      });

      // 5. Post General Ledger journal entry for repair expense if cost incurred
      if (data.repairCost && data.repairCost > 0) {
        await postRepairCostJournal(tx, data.repairLogId, data.repairCost);
      }
    });

    try {
      revalidatePath('/');
      revalidatePath('/repair');
      revalidatePath('/equipment');
      revalidatePath('/ledgers');
    } catch (_) {}
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to restore equipment from repair.' };
  }
}

export async function logYardDamageAction(data: {
  itemId: string;
  damagedQty: number;
  damageDescription: string;
  vendorOrTechnician?: string;
  estimatedCost?: number;
}) {
  try {
    if (!data.itemId) throw new Error('Equipment item must be selected.');
    if (!data.damagedQty || data.damagedQty <= 0) throw new Error('Damaged quantity must be greater than 0.');
    if (!data.damageDescription?.trim()) throw new Error('Damage description is required.');

    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.equipmentItem.findUniqueOrThrow({ where: { id: data.itemId } });

      if (item.yardAvailable < data.damagedQty) {
        throw new Error(
          `Insufficient yard stock. Only ${item.yardAvailable} units available in yard, cannot move ${data.damagedQty} to repair bay.`
        );
      }

      // Move stock: yardAvailable -> underRepair
      const newYard = item.yardAvailable - data.damagedQty;
      const newRepair = item.underRepair + data.damagedQty;

      await tx.equipmentItem.update({
        where: { id: data.itemId },
        data: { yardAvailable: newYard, underRepair: newRepair },
      });

      const log = await tx.repairLog.create({
        data: {
          itemId: data.itemId,
          damagedQty: data.damagedQty,
          repairedQty: 0,
          damageDescription: data.damageDescription,
          repairCost: new Prisma.Decimal(data.estimatedCost || 0),
          vendorOrTechnician: data.vendorOrTechnician || 'Yard Workshop',
          status: 'IN_BAY',
        },
      });

      await tx.stockLedger.create({
        data: {
          itemId: data.itemId,
          movementType: 'INWARD_DAMAGED',
          deltaQty: -data.damagedQty,
          yardBalanceAfter: newYard,
          referenceNo: `REP-IN-${log.id.slice(-6)}`,
          notes: `Direct yard damage intake: ${data.damageDescription} (${data.damagedQty} units)`,
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'CREATE',
          entityType: 'EQUIPMENT',
          entityId: log.id,
          summary: `Moved ${data.damagedQty} units of "${item.name}" from yard to workshop bay for repair.`,
        },
      });

      return log;
    });

    try {
      revalidatePath('/');
      revalidatePath('/repair');
      revalidatePath('/equipment');
    } catch (_) {}

    return { success: true, log: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to log yard damage.' };
  }
}

