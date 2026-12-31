'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { partySchema, partySiteSchema } from '@/lib/validators';

export async function createPartyAction(formData: FormData) {
  try {
    const rawData = {
      name: formData.get('name') as string,
      contactPerson: (formData.get('contactPerson') as string) || null,
      phone: formData.get('phone') as string,
      whatsapp: (formData.get('whatsapp') as string) || null,
      gstin: (formData.get('gstin') as string) || undefined,
      stateCode: (formData.get('stateCode') as string) || '33',
      address: formData.get('address') as string,
      creditLimit: formData.get('creditLimit') ? Number(formData.get('creditLimit')) : 0,
      cautionDepositBalance: formData.get('cautionDepositBalance') ? Number(formData.get('cautionDepositBalance')) : 0,
    };

    const validated = partySchema.parse(rawData);

    const party = await prisma.party.create({
      data: {
        name: validated.name,
        contactPerson: validated.contactPerson,
        phone: validated.phone,
        whatsapp: validated.whatsapp,
        gstin: validated.gstin || null,
        stateCode: validated.stateCode,
        address: validated.address,
        creditLimit: new Prisma.Decimal(validated.creditLimit),
        cautionDepositBalance: new Prisma.Decimal(validated.cautionDepositBalance),
        sites: {
          create: [
            {
              siteName: 'Main Yard / Primary Site',
              address: validated.address,
              stateCode: validated.stateCode,
            },
          ],
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'CREATE',
        entityType: 'PARTY',
        entityId: party.id,
        summary: `Created contractor "${party.name}" (${party.phone}) with initial site`,
        afterJson: JSON.stringify(party),
      },
    });

    revalidatePath('/parties');
    return { success: true, party };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create party.' };
  }
}

export async function addPartySiteAction(data: {
  partyId: string;
  siteName: string;
  address: string;
  stateCode?: string;
  siteEngineerName?: string;
  siteEngineerPhone?: string;
}) {
  try {
    const site = await prisma.partySite.create({
      data: {
        partyId: data.partyId,
        siteName: data.siteName,
        address: data.address,
        stateCode: data.stateCode || '33',
        siteEngineerName: data.siteEngineerName || null,
        siteEngineerPhone: data.siteEngineerPhone || null,
      },
    });

    revalidatePath('/parties');
    return { success: true, site };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add site.' };
  }
}

export async function deleteOrArchivePartyAction(id: string) {
  try {
    const activeBatches = await prisma.rentalBatch.count({
      where: { partyId: id, status: 'ACTIVE' },
    });
    if (activeBatches > 0) {
      throw new Error(`Cannot delete contractor: ${activeBatches} active rental holdings are currently on site!`);
    }

    const unpaidInvoices = await prisma.invoice.count({
      where: { partyId: id, status: { in: ['UNPAID', 'PARTIAL'] } },
    });
    if (unpaidInvoices > 0) {
      throw new Error(`Cannot delete contractor: Unpaid invoice balances exist.`);
    }

    // Soft-archive to protect accounting books
    await prisma.party.update({
      where: { id },
      data: { isArchived: true },
    });

    await prisma.auditLog.create({
      data: {
        action: 'DELETE',
        entityType: 'PARTY',
        entityId: id,
        summary: `Archived contractor record (ID: ${id}) to preserve audit & ledger integrity.`,
      },
    });

    revalidatePath('/parties');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete contractor.' };
  }
}

export async function updatePartyAction(formData: FormData) {
  try {
    const id = formData.get('id') as string;
    const rawData = {
      name: formData.get('name') as string,
      contactPerson: (formData.get('contactPerson') as string) || null,
      phone: formData.get('phone') as string,
      whatsapp: (formData.get('whatsapp') as string) || null,
      gstin: (formData.get('gstin') as string) || undefined,
      stateCode: (formData.get('stateCode') as string) || '33',
      address: formData.get('address') as string,
      creditLimit: formData.get('creditLimit') ? Number(formData.get('creditLimit')) : 0,
      cautionDepositBalance: formData.get('cautionDepositBalance') ? Number(formData.get('cautionDepositBalance')) : 0,
    };

    const validated = partySchema.parse(rawData);

    const party = await prisma.party.update({
      where: { id },
      data: {
        name: validated.name,
        contactPerson: validated.contactPerson,
        phone: validated.phone,
        whatsapp: validated.whatsapp,
        gstin: validated.gstin || null,
        stateCode: validated.stateCode,
        address: validated.address,
        creditLimit: new Prisma.Decimal(validated.creditLimit),
        cautionDepositBalance: new Prisma.Decimal(validated.cautionDepositBalance),
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'UPDATE',
        entityType: 'PARTY',
        entityId: party.id,
        summary: `Updated contractor profile for "${party.name}" (Credit Limit: ₹${validated.creditLimit})`,
        afterJson: JSON.stringify(party),
      },
    });

    revalidatePath('/parties');
    return { success: true, party };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update party.' };
  }
}

export async function recordCautionDepositAction(data: {
  partyId: string;
  amount: number;
  paymentMode: 'CASH' | 'NEFT_RTGS' | 'UPI' | 'CHEQUE' | 'BANK_TRANSFER';
  notes?: string;
}) {
  try {
    if (data.amount <= 0) throw new Error('Deposit amount must be greater than zero.');

    const party = await prisma.party.update({
      where: { id: data.partyId },
      data: {
        cautionDepositBalance: {
          increment: new Prisma.Decimal(data.amount),
        },
      },
    });

    // Record voucher for audit & compliance
    const voucherCount = await prisma.voucher.count();
    const voucherNo = `DEP-${String(voucherCount + 1).padStart(4, '0')}`;
    const mappedMode = data.paymentMode === 'BANK_TRANSFER' ? 'NEFT_RTGS' : data.paymentMode;

    await prisma.voucher.create({
      data: {
        voucherNo,
        voucherType: 'RECEIPT',
        paymentMode: mappedMode,
        partyId: data.partyId,
        amount: new Prisma.Decimal(data.amount),
        date: new Date(),
        notes: data.notes || `Security Caution Deposit from ${party.name}`,
      },
    });

    revalidatePath('/parties');
    revalidatePath('/vouchers');
    revalidatePath('/ledgers');
    return { success: true, party };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to record caution deposit.' };
  }
}


