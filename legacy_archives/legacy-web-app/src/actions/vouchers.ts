'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { postPaymentReceipt, postChequeBounce, postGenericVoucher } from '@/lib/engines/accounting-engine';

export async function createVoucherAction(data: {
  voucherType: 'RECEIPT' | 'PAYMENT' | 'EXPENSE' | 'CONTRA';
  paymentMode: 'CASH' | 'UPI' | 'NEFT_RTGS' | 'CHEQUE' | 'DEPOSIT_ADJUST';
  amount: number;
  date: Date | string;
  partyId?: string;
  invoiceId?: string;
  expenseAccountId?: string;
  destinationAccountId?: string;
  pdcDate?: Date | string | null;
  chequeNo?: string | null;
  chequeBank?: string | null;
  referenceNo?: string | null;
  notes?: string | null;
}) {
  try {
    const count = await prisma.voucher.count();
    let prefix = 'VCH-';
    if (data.voucherType === 'RECEIPT') prefix = data.paymentMode === 'CHEQUE' && data.pdcDate ? 'PDC-' : 'RCT-';
    if (data.voucherType === 'PAYMENT') prefix = 'PAY-';
    if (data.voucherType === 'EXPENSE') prefix = 'EXP-';
    if (data.voucherType === 'CONTRA') prefix = 'CON-';

    const voucherNo = `${prefix}${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
    const isPdc = data.paymentMode === 'CHEQUE' && data.pdcDate && new Date(data.pdcDate) > new Date();

    const voucher = await prisma.$transaction(async (tx) => {
      const v = await tx.voucher.create({
        data: {
          voucherNo,
          voucherType: data.voucherType,
          paymentMode: data.paymentMode,
          partyId: data.partyId || null,
          invoiceId: data.invoiceId || null,
          amount: new Prisma.Decimal(data.amount),
          date: new Date(data.date),
          pdcDate: data.pdcDate ? new Date(data.pdcDate) : null,
          chequeNo: data.chequeNo || null,
          chequeBank: data.chequeBank || null,
          chequeStatus: data.paymentMode === 'CHEQUE' ? (isPdc ? 'PENDING_PDC' : 'CLEARED') : null,
          referenceNo: data.referenceNo || null,
          notes: data.notes || null,
        },
      });

      // If not pending PDC, post journal entry right away
      if (!isPdc) {
        await postGenericVoucher(tx, v.id, {
          expenseAccountId: data.expenseAccountId,
          destinationAccountId: data.destinationAccountId,
        });
      }

      await tx.auditLog.create({
        data: {
          action: 'PAYMENT',
          entityType: 'VOUCHER',
          entityId: v.id,
          summary: `Created ${v.voucherType} ${v.voucherNo} for ₹${data.amount} (${data.paymentMode})`,
        },
      });

      return v;
    });

    try {
      revalidatePath('/');
      revalidatePath('/vouchers');
      revalidatePath('/invoices');
      revalidatePath('/ledgers');
    } catch (_) {}

    return { success: true, voucher };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to record voucher.' };
  }
}

export async function createPaymentReceiptAction(data: {
  partyId?: string;
  invoiceId?: string;
  amount: number;
  paymentMode: 'CASH' | 'UPI' | 'NEFT_RTGS' | 'CHEQUE' | 'DEPOSIT_ADJUST';
  date: Date | string;
  pdcDate?: Date | string | null;
  chequeNo?: string | null;
  chequeBank?: string | null;
  referenceNo?: string | null;
  notes?: string | null;
}) {
  return createVoucherAction({
    ...data,
    voucherType: 'RECEIPT',
  });
}

export async function clearPdcAction(voucherId: string) {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.voucher.update({
        where: { id: voucherId },
        data: { chequeStatus: 'CLEARED' },
      });

      await postPaymentReceipt(tx, voucherId);

      await tx.auditLog.create({
        data: {
          action: 'PAYMENT',
          entityType: 'VOUCHER',
          entityId: voucherId,
          summary: `PDC Cheque cleared and posted to General Ledger`,
        },
      });
    });

    try {
      revalidatePath('/');
      revalidatePath('/vouchers');
      revalidatePath('/invoices');
      revalidatePath('/ledgers');
    } catch (_) {}
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to clear PDC.' };
  }
}

export async function bounceChequeAction(voucherId: string) {
  try {
    await prisma.$transaction(async (tx) => {
      await postChequeBounce(tx, voucherId);

      await tx.auditLog.create({
        data: {
          action: 'PAYMENT',
          entityType: 'VOUCHER',
          entityId: voucherId,
          summary: `CHEQUE BOUNCE REVERSAL: Re-instated Accounts Receivable and reversed bank entry`,
        },
      });
    });

    try {
      revalidatePath('/');
      revalidatePath('/vouchers');
      revalidatePath('/invoices');
      revalidatePath('/ledgers');
    } catch (_) {}
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to bounce cheque.' };
  }
}

