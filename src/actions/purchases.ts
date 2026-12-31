'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { performPhysicalStockAudit } from '@/lib/engines/inventory-engine';
import { postVendorPurchaseJournal } from '@/lib/engines/accounting-engine';

export async function createVendorPurchaseAction(data: {
  vendorName: string;
  vendorGstin?: string;
  billNo?: string;
  purchaseDate: Date | string;
  totalAmount: number;
  gstAmount: number;
  notes?: string;
  items: { itemId: string; qty: number; unitCost: number }[];
}) {
  try {
    const purchase = await prisma.$transaction(async (tx) => {
      const p = await tx.vendorPurchase.create({
        data: {
          vendorName: data.vendorName,
          vendorGstin: data.vendorGstin || null,
          billNo: data.billNo || null,
          purchaseDate: new Date(data.purchaseDate),
          totalAmount: new Prisma.Decimal(data.totalAmount),
          gstAmount: new Prisma.Decimal(data.gstAmount),
          notes: data.notes || null,
        },
      });

      // Update stock for purchased equipment
      for (const item of data.items) {
        const dbItem = await tx.equipmentItem.findUniqueOrThrow({ where: { id: item.itemId } });
        const newTotal = dbItem.totalOwned + item.qty;
        const newYard = dbItem.yardAvailable + item.qty;

        await tx.equipmentItem.update({
          where: { id: item.itemId },
          data: {
            totalOwned: newTotal,
            yardAvailable: newYard,
          },
        });

        await tx.stockLedger.create({
          data: {
            itemId: item.itemId,
            movementType: 'PURCHASE',
            deltaQty: item.qty,
            yardBalanceAfter: newYard,
            referenceNo: data.billNo || `PUR-${p.id.slice(-6)}`,
            notes: `Purchased from ${data.vendorName} @ ₹${item.unitCost}/unit`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          action: 'CREATE',
          entityType: 'STOCK',
          entityId: p.id,
          summary: `Recorded new vendor purchase from ${data.vendorName} (Bill: ${data.billNo || 'N/A'}) for ₹${data.totalAmount}`,
        },
      });

      // Post balanced General Ledger journal entry for Capitalized Inventory Assets and ITC
      await postVendorPurchaseJournal(tx, p.id);

      return p;
    });

    try {
      revalidatePath('/');
      revalidatePath('/purchases');
      revalidatePath('/equipment');
      revalidatePath('/ledgers');
      revalidatePath('/gst');
    } catch (_) {}
    return { success: true, purchase };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to record purchase.' };
  }
}

export async function submitStockAuditAction(audits: { itemId: string; physicalCount: number; notes?: string }[]) {
  try {
    const results = await prisma.$transaction(async (tx) => {
      return performPhysicalStockAudit(tx, audits);
    });

    try {
      revalidatePath('/');
      revalidatePath('/purchases');
      revalidatePath('/equipment');
    } catch (_) {}
    return { success: true, results };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to complete physical audit.' };
  }
}

