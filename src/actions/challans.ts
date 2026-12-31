'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import {
  processOutwardChallan,
  processInwardReturn,
  processSiteTransfer,
} from '@/lib/engines/rental-engine';

export async function createOutwardChallanAction(data: {
  partyId: string;
  toSiteId: string;
  challanDate: Date | string;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  transportFee?: number;
  hamaliFee?: number;
  receiverSignature?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  notes?: string | null;
  items: { itemId: string; qty: number; rate?: number }[];
}) {
  try {
    if (!data.partyId || !data.toSiteId) {
      throw new Error('Contractor and delivery site must be selected.');
    }
    if (!data.items || data.items.length === 0) {
      throw new Error('At least one item must be added for dispatch.');
    }

    const challan = await prisma.$transaction(async (tx) => {
      return processOutwardChallan(tx, {
        partyId: data.partyId,
        toSiteId: data.toSiteId,
        challanDate: new Date(data.challanDate),
        vehicleNo: data.vehicleNo,
        driverName: data.driverName,
        driverPhone: data.driverPhone,
        transportFee: data.transportFee,
        hamaliFee: data.hamaliFee,
        receiverSignature: data.receiverSignature,
        receiverName: data.receiverName,
        receiverPhone: data.receiverPhone,
        notes: data.notes,
        items: data.items,
      });
    });

    try {
      revalidatePath('/');
      revalidatePath('/challans');
      revalidatePath('/parties');
    } catch (_) {}
    return { success: true, challan };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to dispatch outward challan.' };
  }
}

export async function createInwardReturnAction(data: {
  partyId: string;
  fromSiteId: string;
  challanDate: Date | string;
  vehicleNo?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  transportFee?: number;
  receiverSignature?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  notes?: string | null;
  lines: {
    itemId: string;
    qtyGood: number;
    qtyDamaged: number;
    qtyLost: number;
    appliedRepairFee?: number;
    appliedShortageFee?: number;
  }[];
  graceHours?: number;
}) {
  try {
    if (!data.partyId || !data.fromSiteId) {
      throw new Error('Contractor and return site must be selected.');
    }
    if (!data.lines || data.lines.length === 0) {
      throw new Error('At least one return item row is required.');
    }

    const challan = await prisma.$transaction(async (tx) => {
      return processInwardReturn(tx, {
        partyId: data.partyId,
        fromSiteId: data.fromSiteId,
        challanDate: new Date(data.challanDate),
        vehicleNo: data.vehicleNo,
        driverName: data.driverName,
        driverPhone: data.driverPhone,
        transportFee: data.transportFee,
        receiverSignature: data.receiverSignature,
        receiverName: data.receiverName,
        receiverPhone: data.receiverPhone,
        notes: data.notes,
        lines: data.lines,
        graceHours: data.graceHours,
      });
    });

    try {
      revalidatePath('/');
      revalidatePath('/challans');
      revalidatePath('/repair');
      revalidatePath('/parties');
    } catch (_) {}
    return { success: true, challan };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to process return challan.' };
  }
}

export async function signChallanAction(challanId: string, data: {
  receiverSignature: string;
  receiverName: string;
  receiverPhone?: string | null;
}) {
  try {
    if (!challanId) throw new Error('Challan ID is required.');
    if (!data.receiverSignature) throw new Error('Signature data is missing.');

    const updated = await prisma.challan.update({
      where: { id: challanId },
      data: {
        receiverSignature: data.receiverSignature,
        receiverName: data.receiverName || 'Transporter / Driver',
        receiverPhone: data.receiverPhone || null,
        signedAt: new Date(),
      },
    });

    try {
      revalidatePath('/');
      revalidatePath('/challans');
    } catch (_) {}
    return { success: true, challan: updated };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to record signature.' };
  }
}

export async function createSiteTransferAction(data: {
  partyId: string;
  fromSiteId: string;
  toSiteId: string;
  challanDate: Date | string;
  vehicleNo?: string | null;
  driverName?: string | null;
  transportFee?: number;
  lines: { itemId: string; qty: number }[];
}) {
  try {
    if (data.fromSiteId === data.toSiteId) {
      throw new Error('Source site and destination site cannot be identical.');
    }

    const challan = await prisma.$transaction(async (tx) => {
      return processSiteTransfer(tx, {
        partyId: data.partyId,
        fromSiteId: data.fromSiteId,
        toSiteId: data.toSiteId,
        challanDate: new Date(data.challanDate),
        vehicleNo: data.vehicleNo,
        driverName: data.driverName,
        transportFee: data.transportFee,
        lines: data.lines,
      });
    });

    try {
      revalidatePath('/');
      revalidatePath('/challans');
    } catch (_) {}
    return { success: true, challan };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to transfer site stock.' };
  }
}

export async function voidChallanAction(data: {
  challanId: string;
  reason: string;
}) {
  try {
    if (!data.challanId) throw new Error('Challan ID is required.');
    if (!data.reason?.trim()) throw new Error('A reason is required to void a Delivery Challan.');

    const voidedChallan = await prisma.$transaction(async (tx) => {
      const challan = await tx.challan.findUniqueOrThrow({
        where: { id: data.challanId },
        include: { lines: { include: { item: true } } },
      });

      if (challan.status === 'VOID') {
        throw new Error(`Challan ${challan.dcNumber} is already voided.`);
      }

      if (challan.type === 'OUTWARD') {
        // Reverse outward dispatch: add back to yardAvailable, reduce outOnRent
        for (const line of challan.lines) {
          const item = await tx.equipmentItem.findUniqueOrThrow({ where: { id: line.itemId } });
          const newYard = item.yardAvailable + line.qtyGood;
          const newOut = Math.max(0, item.outOnRent - line.qtyGood);

          await tx.equipmentItem.update({
            where: { id: line.itemId },
            data: { yardAvailable: newYard, outOnRent: newOut },
          });

          await tx.stockLedger.create({
            data: {
              itemId: line.itemId,
              movementType: 'AUDIT_ADJUST',
              deltaQty: line.qtyGood,
              yardBalanceAfter: newYard,
              referenceNo: `VOID-${challan.dcNumber}`,
              notes: `Voided Outward DC ${challan.dcNumber}: ${data.reason}`,
            },
          });
        }

        // Close/cancel active rental batches created by this challan
        await tx.rentalBatch.updateMany({
          where: { sourceChallanId: challan.id },
          data: { status: 'CANCELLED', openQty: 0 },
        });
      } else if (challan.type === 'INWARD') {
        // Reverse inward return
        for (const line of challan.lines) {
          const item = await tx.equipmentItem.findUniqueOrThrow({ where: { id: line.itemId } });
          const newYard = Math.max(0, item.yardAvailable - line.qtyGood);
          const newRepair = Math.max(0, item.underRepair - line.qtyDamaged);
          const newLost = Math.max(0, item.lostScrapped - line.qtyLost);
          const totalReturned = line.qtyGood + line.qtyDamaged + line.qtyLost;
          const newOut = item.outOnRent + totalReturned;

          await tx.equipmentItem.update({
            where: { id: line.itemId },
            data: {
              yardAvailable: newYard,
              underRepair: newRepair,
              lostScrapped: newLost,
              outOnRent: newOut,
            },
          });

          await tx.stockLedger.create({
            data: {
              itemId: line.itemId,
              movementType: 'AUDIT_ADJUST',
              deltaQty: -line.qtyGood,
              yardBalanceAfter: newYard,
              referenceNo: `VOID-${challan.dcNumber}`,
              notes: `Voided Inward DC ${challan.dcNumber}: Restored ${totalReturned} units to customer site holding.`,
            },
          });
        }
      }

      const updated = await tx.challan.update({
        where: { id: data.challanId },
        data: {
          status: 'VOID',
          notes: `${challan.notes ? `${challan.notes} | ` : ''}[VOIDED]: ${data.reason}`,
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'DELETE',
          entityType: 'CHALLAN',
          entityId: challan.id,
          summary: `Voided Delivery Challan ${challan.dcNumber}: ${data.reason}`,
        },
      });

      return updated;
    });

    try {
      revalidatePath('/');
      revalidatePath('/challans');
      revalidatePath('/equipment');
      revalidatePath('/parties');
    } catch (_) {}

    return { success: true, challan: voidedChallan };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to void delivery challan.' };
  }
}

