'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { addEquipmentItem, editEquipmentItem, deleteOrArchiveEquipmentItem } from '@/lib/engines/inventory-engine';
import { equipmentSchema, equipmentEditSchema, kitSchema } from '@/lib/validators';

export async function createEquipmentAction(formData: FormData) {
  try {
    const rawData = {
      sku: formData.get('sku') as string,
      name: formData.get('name') as string,
      unit: formData.get('unit') as string,
      trackingMode: formData.get('trackingMode') as string || 'BULK',
      openingQty: formData.get('openingQty') ? Number(formData.get('openingQty')) : 0,
      lowStockThreshold: formData.get('lowStockThreshold') ? Number(formData.get('lowStockThreshold')) : 10,
      dailyRate: formData.get('dailyRate') ? Number(formData.get('dailyRate')) : 0,
      weeklyRate: formData.get('weeklyRate') ? Number(formData.get('weeklyRate')) : 0,
      monthlyRate: formData.get('monthlyRate') ? Number(formData.get('monthlyRate')) : 0,
      minRentalDays: formData.get('minRentalDays') ? Number(formData.get('minRentalDays')) : 1,
      replacementCost: formData.get('replacementCost') ? Number(formData.get('replacementCost')) : 0,
      defaultRepairFee: formData.get('defaultRepairFee') ? Number(formData.get('defaultRepairFee')) : 0,
      taxGroupId: formData.get('taxGroupId') as string,
      customGstRate: formData.get('customGstRate') ? Number(formData.get('customGstRate')) : null,
    };

    const validated = equipmentSchema.parse(rawData);

    const result = await prisma.$transaction(async (tx) => {
      return addEquipmentItem(tx, validated);
    });

    revalidatePath('/');
    revalidatePath('/equipment');
    return { success: true, item: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create equipment item.' };
  }
}

export async function updateEquipmentAction(formData: FormData) {
  try {
    const rawData = {
      id: formData.get('id') as string,
      sku: formData.get('sku') as string,
      name: formData.get('name') as string,
      unit: formData.get('unit') as string,
      trackingMode: formData.get('trackingMode') as string,
      lowStockThreshold: formData.get('lowStockThreshold') ? Number(formData.get('lowStockThreshold')) : 10,
      dailyRate: formData.get('dailyRate') ? Number(formData.get('dailyRate')) : 0,
      weeklyRate: formData.get('weeklyRate') ? Number(formData.get('weeklyRate')) : 0,
      monthlyRate: formData.get('monthlyRate') ? Number(formData.get('monthlyRate')) : 0,
      minRentalDays: formData.get('minRentalDays') ? Number(formData.get('minRentalDays')) : 1,
      replacementCost: formData.get('replacementCost') ? Number(formData.get('replacementCost')) : 0,
      defaultRepairFee: formData.get('defaultRepairFee') ? Number(formData.get('defaultRepairFee')) : 0,
      taxGroupId: formData.get('taxGroupId') as string,
      customGstRate: formData.get('customGstRate') ? Number(formData.get('customGstRate')) : null,
      stockAdjustmentDelta: formData.get('stockAdjustmentDelta') ? Number(formData.get('stockAdjustmentDelta')) : 0,
      stockAdjustmentReason: (formData.get('stockAdjustmentReason') as string) || undefined,
    };

    const validated = equipmentEditSchema.parse(rawData);

    const result = await prisma.$transaction(async (tx) => {
      return editEquipmentItem(tx, validated);
    });

    revalidatePath('/');
    revalidatePath('/equipment');
    return { success: true, item: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update equipment item.' };
  }
}

export async function deleteEquipmentAction(id: string) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      return deleteOrArchiveEquipmentItem(tx, id);
    });

    revalidatePath('/');
    revalidatePath('/equipment');
    return { success: true, result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete or archive equipment.' };
  }
}

export async function createKitAction(data: { name: string; description?: string; lines: { itemId: string; defaultQty: number }[] }) {
  try {
    const validated = kitSchema.parse(data);

    const kit = await prisma.equipmentKit.create({
      data: {
        name: validated.name,
        description: validated.description,
        lines: {
          create: validated.lines.map((l) => ({
            itemId: l.itemId,
            defaultQty: l.defaultQty,
          })),
        },
      },
      include: { lines: { include: { item: true } } },
    });

    revalidatePath('/equipment');
    return { success: true, kit };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create kit.' };
  }
}

export async function deleteKitAction(id: string) {
  try {
    await prisma.equipmentKitLine.deleteMany({ where: { kitId: id } });
    await prisma.equipmentKit.delete({ where: { id } });
    revalidatePath('/equipment');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete kit.' };
  }
}


