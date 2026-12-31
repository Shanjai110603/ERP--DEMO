'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { companySettingsSchema } from '@/lib/validators';
import { Prisma } from '@prisma/client';

export async function updateCompanySettingsAction(formData: FormData) {
  try {
    const rawData = {
      companyName: formData.get('companyName') as string,
      tagline: (formData.get('tagline') as string) || null,
      address: formData.get('address') as string,
      city: formData.get('city') as string,
      state: formData.get('state') as string,
      stateCode: formData.get('stateCode') as string || '33',
      gstin: formData.get('gstin') as string,
      pan: formData.get('pan') as string,
      phone: formData.get('phone') as string,
      email: formData.get('email') as string,
      bankName: formData.get('bankName') as string,
      accountNo: formData.get('accountNo') as string,
      ifsc: formData.get('ifsc') as string,
      upiId: formData.get('upiId') as string,
      dcPrefix: (formData.get('dcPrefix') as string) || 'DC-',
      invoicePrefix: (formData.get('invoicePrefix') as string) || 'INV-',
      graceHours: Number(formData.get('graceHours') || 2),
      termsAndConditions: formData.get('termsAndConditions') as string,
      enableGst: formData.has('enableGst') ? formData.get('enableGst') === 'true' : true,
      enableIgst: formData.has('enableIgst') ? formData.get('enableIgst') === 'true' : true,
      enableTransportFee: formData.has('enableTransportFee') ? formData.get('enableTransportFee') === 'true' : true,
      enableHamaliFee: formData.has('enableHamaliFee') ? formData.get('enableHamaliFee') === 'true' : true,
      enableDamageFee: formData.has('enableDamageFee') ? formData.get('enableDamageFee') === 'true' : true,
      enableShortageFee: formData.has('enableShortageFee') ? formData.get('enableShortageFee') === 'true' : true,
      enableCautionDeposit: formData.has('enableCautionDeposit') ? formData.get('enableCautionDeposit') === 'true' : true,
      enableRoundOff: formData.has('enableRoundOff') ? formData.get('enableRoundOff') === 'true' : true,
      enableRepairModule: formData.has('enableRepairModule') ? formData.get('enableRepairModule') === 'true' : true,
      enableHsnCode: formData.has('enableHsnCode') ? formData.get('enableHsnCode') === 'true' : true,
      enableQrCodeOnPrint: formData.has('enableQrCodeOnPrint') ? formData.get('enableQrCodeOnPrint') === 'true' : true,
      enableGatePassOnInvoice: formData.has('enableGatePassOnInvoice') ? formData.get('enableGatePassOnInvoice') === 'true' : true,
    };

    const validated = companySettingsSchema.parse(rawData);

    const existing = await prisma.companySettings.findFirst();

    if (existing) {
      await prisma.companySettings.update({
        where: { id: existing.id },
        data: validated,
      });
      await prisma.auditLog.create({
        data: {
          action: 'UPDATE',
          entityType: 'SETTINGS',
          entityId: existing.id,
          summary: `Updated Company Settings & Statutory GST Profile for "${validated.companyName}"`,
        },
      });
    } else {
      const created = await prisma.companySettings.create({
        data: validated,
      });
      await prisma.auditLog.create({
        data: {
          action: 'CREATE',
          entityType: 'SETTINGS',
          entityId: created.id,
          summary: `Configured initial Company Profile for "${validated.companyName}"`,
        },
      });
    }

    try {
      revalidatePath('/');
      revalidatePath('/settings');
    } catch (_) {}
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update company profile.' };
  }
}

export async function updateFeeTogglesAction(toggles: {
  enableGst?: boolean;
  enableIgst?: boolean;
  enableTransportFee?: boolean;
  enableHamaliFee?: boolean;
  enableDamageFee?: boolean;
  enableShortageFee?: boolean;
  enableCautionDeposit?: boolean;
  enableRoundOff?: boolean;
  enableRepairModule?: boolean;
  enableHsnCode?: boolean;
  enableQrCodeOnPrint?: boolean;
  enableGatePassOnInvoice?: boolean;
}) {
  try {
    const existing = await prisma.companySettings.findFirst();
    if (!existing) throw new Error('Settings not initialized');
    const updated = await prisma.companySettings.update({
      where: { id: existing.id },
      data: toggles,
    });
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE',
        entityType: 'SETTINGS',
        entityId: existing.id,
        summary: 'Updated Fees and Taxes Feature Toggles',
      },
    });
    try {
      revalidatePath('/');
      revalidatePath('/settings');
      revalidatePath('/invoices');
      revalidatePath('/challans');
      revalidatePath('/billing');
    } catch (_) {}
    return { success: true, settings: updated };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to update toggles' };
  }
}

export async function createTaxGroupAction(data: { name: string; hsnSacCode: string; defaultGstRate: number }) {
  try {
    const tg = await prisma.taxGroup.create({
      data: {
        name: data.name,
        hsnSacCode: data.hsnSacCode,
        defaultGstRate: new Prisma.Decimal(data.defaultGstRate),
      },
    });
    try {
      revalidatePath('/settings');
    } catch (_) {}
    return { success: true, taxGroup: tg };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create tax group.' };
  }
}

export async function updateTaxGroupAction(data: { id: string; name: string; hsnSacCode: string; defaultGstRate: number }) {
  try {
    if (!data.id) throw new Error('Tax Group ID is required.');
    const tg = await prisma.taxGroup.update({
      where: { id: data.id },
      data: {
        name: data.name,
        hsnSacCode: data.hsnSacCode,
        defaultGstRate: new Prisma.Decimal(data.defaultGstRate),
      },
    });
    try {
      revalidatePath('/settings');
      revalidatePath('/equipment');
    } catch (_) {}
    return { success: true, taxGroup: tg };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update tax group.' };
  }
}

export async function deleteTaxGroupAction(id: string) {
  try {
    if (!id) throw new Error('Tax Group ID is required.');

    // Check if any equipment items are currently assigned to this tax group
    const itemCount = await prisma.equipmentItem.count({
      where: { taxGroupId: id },
    });

    if (itemCount > 0) {
      throw new Error(`Cannot delete this Tax Group: ${itemCount} equipment items are currently linked to it.`);
    }

    await prisma.taxGroup.delete({
      where: { id },
    });

    try {
      revalidatePath('/settings');
      revalidatePath('/equipment');
    } catch (_) {}
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete tax group.' };
  }
}

